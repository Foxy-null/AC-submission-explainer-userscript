// ==UserScript==
// @name         AC submission explainer
// @namespace    https://github.com/Foxy-null/AC-submission-explainer-userscript
// @version      1.0.1
// @description  AtCoderの提出ページで、問題文と提出コードを使った解説プロンプトをコピーします。
// @match        https://atcoder.jp/contests/*/submissions/*
// @noframes
// @require      https://cdn.jsdelivr.net/npm/turndown@7.1.1/dist/turndown.js#sha256=b7e8f59e7c80aa531f6feaea211e70594ba5dac88696161b4f907a00b5d58fa0
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==

(() => {
  'use strict';

  const submission = location.pathname.match(/^\/contests\/([^/]+)\/submissions\/\d+\/?$/);
  if (!submission) return;
  const source = document.querySelector('pre#submission-code, pre[id^="for_copy"]');
  if (!source) return;

  const defaultTemplate = `{{コンテスト名}}の{{問題記号}}問題({{問題名}})の問題文を、一緒に与えられる提出コードをもとに分かりやすく解説してください。

### 解説してほしいコード
\`\`\`
{{提出コード}}
\`\`\`

{{問題文}}`;
  const fields = ['問題文', '提出コード', 'コンテスト名', '問題記号', '問題名'];
  const readTemplate = () => GM.getValue('promptTemplate', defaultTemplate);

  function taskLink() {
    const header = [...document.querySelectorAll('tr th')].find(th => /^(問題|Task)$/.test(th.textContent.trim()));
    const link = header?.closest('tr').querySelector('td a[href]');
    if (!link || link.origin !== location.origin || !/^\/contests\/[^/]+\/tasks\/[^/]+\/?$/.test(link.pathname)) {
      throw new Error('提出情報に問題リンクが見つかりません。');
    }
    return link;
  }

  async function problemStatement(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`問題文を取得できませんでした（HTTP ${response.status}）。`);
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const statement = doc.querySelector('#task-statement');
    let sections = [...(statement?.querySelectorAll('.lang-ja') ?? [])];
    if (!sections.length && statement && !statement.querySelector('.lang-en') && /問題文|入力例/.test(statement.textContent)) {
      sections = [statement];
    }
    if (!sections.length) throw new Error('日本語の問題文が見つかりません。問題ページを開けるか確認してください。');
    const markdown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
    return sections.map(section => markdown.turndown(section)).join('\n\n');
  }

  async function generate(template) {
    const values = { コンテスト名: submission[1] };
    if (template.includes('{{提出コード}}')) {
      const raw = document.querySelector('pre[id^="for_copy"]');
      const lines = source.querySelectorAll('ol.linenums > li');
      values.提出コード = raw?.textContent ?? (lines.length
        ? [...lines].map(line => line.textContent).join('\n')
        : source.textContent);
    }
    if (template.includes('{{問題記号}}') || template.includes('{{問題名}}')) {
      const parts = taskLink().textContent.trim().match(/^(.+?)\s+-\s+(.+)$/);
      if (!parts) throw new Error('問題記号と問題名を読み取れませんでした。');
      [, values.問題記号, values.問題名] = parts;
    }
    if (template.includes('{{問題文}}')) values.問題文 = await problemStatement(taskLink().href);
    return template.replace(/\{\{([^{}]+)\}\}/g, (token, key) => Object.hasOwn(values, key) ? values[key] : token);
  }

  const panel = document.createElement('div');
  panel.className = 'form-group';
  panel.innerHTML = `
    <button type="button" class="btn btn-primary btn-sm">解説プロンプトをコピー</button>
    <span role="status"></span>
    <details>
      <summary>テンプレート設定</summary>
      <form>
        <label for="ac-explainer-template">プロンプトのテンプレート</label>
        <textarea id="ac-explainer-template" class="form-control" rows="8" required></textarea>
        <div aria-label="差し込み項目" role="group"></div>
        <button type="submit" class="btn btn-primary btn-sm">保存</button>
        <button type="button" class="btn btn-default btn-sm" data-reset>初期値に戻す</button>
      </form>
    </details>`;
  (document.getElementById('submission-code') ?? source).before(panel);
  const copy = panel.querySelector('button');
  const status = panel.querySelector('[role="status"]');
  const details = panel.querySelector('details');
  const editor = panel.querySelector('textarea');
  const form = panel.querySelector('form');

  copy.addEventListener('click', async () => {
    copy.disabled = true;
    status.textContent = 'プロンプトを生成しています…';
    try {
      // Safariでは、問題文の取得を待つ前にタップ操作から書き込みを開始する。
      const prompt = readTemplate().then(generate);
      const item = new ClipboardItem({ 'text/plain': prompt });
      await Promise.all([prompt, navigator.clipboard.write([item])]);
      status.textContent = 'コピーしました。';
    } catch (error) {
      status.textContent = `コピーできませんでした。 ${error.message}`;
    } finally {
      copy.disabled = false;
    }
  });

  const summary = details.querySelector('summary');
  summary.addEventListener('click', async () => {
    if (details.open || form.hidden) return;
    form.hidden = true;
    try {
      editor.value = await readTemplate();
    } catch (error) {
      details.open = false;
      status.textContent = `テンプレートを読み込めませんでした。 ${error.message}`;
    } finally {
      form.hidden = false;
    }
  });
  for (const field of fields) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-default btn-xs';
    button.textContent = `{{${field}}}`;
    button.addEventListener('click', () => {
      editor.setRangeText(button.textContent, editor.selectionStart, editor.selectionEnd, 'end');
      editor.focus();
    });
    form.querySelector('[role="group"]').append(button, ' ');
  }
  form.querySelector('[data-reset]').addEventListener('click', () => {
    editor.value = defaultTemplate;
    editor.focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editor.value.trim()) {
      status.textContent = 'テンプレートを入力してください。';
      editor.focus();
      return;
    }
    const text = editor.value;
    try {
      await GM.setValue('promptTemplate', text);
      if (editor.value === text) {
        details.open = false;
        status.textContent = 'この端末に保存しました。';
        summary.focus();
      }
    } catch (error) {
      status.textContent = `保存できませんでした。 ${error.message}`;
    }
  });
})();
