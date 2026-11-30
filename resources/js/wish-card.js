const wishCards = {
  fontReady: document.fonts.load('400 20px "Cafe24 Shiningstar"').catch(() => []),

  assign(slots, wishes) {
    const names = {globe: "globe", soldier: "nutcracker", stocking: "stocking", cookie: "ginger", gold: "fluted"};
    const assignments = new Map();
    const remaining = [...slots];
    for (const wish of wishes) {
      if (!remaining.length) break;
      const index = remaining.findIndex(slot => slot.art.name === names[wish.kind]);
      const [slot] = remaining.splice(Math.max(0, index), 1);
      assignments.set(slot, wish);
    }
    return assignments;
  },

  // 명패 안에서 가장 크게 읽히는 줄 수를 고릅니다. 비슷한 폭이면 띄어쓰기에서 나눕니다.
  layout(context, text, width, height) {
    const chars = Array.from(text.trim());
    const family = '"Cafe24 Shiningstar","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    context.font = '400 100px ' + family;
    const measure = line => context.measureText(line).width / 100;
    let best = {size: 0, lines: [], family};
    for (let rows = 1; rows <= Math.min(3, chars.length); rows++) {
      const lines = [];
      let start = 0;
      for (let row = 1; row < rows; row++) {
        const target = measure(chars.slice(start).join("")) / (rows - row + 1);
        let cut = start + 1;
        let lowestCost = Infinity;
        for (let i = cut; i <= chars.length - (rows - row); i++) {
          const part = chars.slice(start, i).join("").trim();
          if (!part) continue;
          const midWord = chars[i - 1] !== " " && chars[i] !== " ";
          const cost = Math.abs(measure(part) - target) + (midWord ? 1.4 : 0);
          if (cost < lowestCost) { cut = i; lowestCost = cost; }
        }
        lines.push(chars.slice(start, cut).join("").trim());
        start = cut;
      }
      lines.push(chars.slice(start).join("").trim());
      const widest = Math.max(...lines.map(measure), 1);
      const size = Math.min(width * .35, height / (rows * 1.08), width / widest);
      if (size > best.size * 1.04) best = {size, lines, family};
    }
    return best;
  },

  write(context, text, x, y, width, height = width * .52) {
    if (!text) return;
    context.save();
    const {lines, size, family} = this.layout(context, text, width, height);
    context.font = '400 ' + size + 'px ' + family;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#462e26";
    lines.forEach((line, i) => {
      context.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.08, width);
    });
    context.restore();
  }
};
