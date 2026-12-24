const labels: Record<string, string> = {
  mathematics: '数学',
  physics: '物理',
  astronomy: '天文'
};

export function subjectLabel(id: string) {
  return Object.hasOwn(labels, id) ? labels[id] : id;
}
