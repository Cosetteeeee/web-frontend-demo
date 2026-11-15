let highlighterPromise;

async function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
      import('@shikijs/langs/python'),
      import('@shikijs/langs/javascript'),
      import('@shikijs/themes/github-light'),
    ]).then(([core, engine, python, javascript, theme]) => core.createHighlighterCore({
      themes: [theme.default],
      langs: [python.default, javascript.default],
      engine: engine.createJavaScriptRegexEngine(),
    }));
  }
  return highlighterPromise;
}

export async function highlightCode(code, language, activeLines) {
  const highlighter = await getHighlighter();
  return highlighter.codeToHtml(code, {
    lang: language,
    theme: 'github-light',
    transformers: [{
      line(node, line) {
        node.properties['data-line'] = line;
        if (activeLines.has(line)) {
          node.properties.class = `${node.properties.class ?? ''} is-active`.trim();
        }
      },
    }],
  });
}
