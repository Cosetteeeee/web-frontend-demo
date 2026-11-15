export async function loadJson(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`数据文件读取失败（HTTP ${response.status}）`);
  }

  return response.json();
}

export function formatText(template, values = {}) {
  return template.replace(/\{([a-z_]+)\}/g, (placeholder, key) => {
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      return String(values[key]);
    }

    return placeholder;
  });
}

export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}
