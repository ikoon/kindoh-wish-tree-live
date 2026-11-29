const wishCards = {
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

  write(context, text, x, y, width) {
    if (!text) return;
    const chars = Array.from(text);
    const cut = Math.ceil(chars.length / 2);
    const lines = chars.length <= 6 ? [text] : [chars.slice(0, cut).join("").trim(), chars.slice(cut).join("").trim()];
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#462e26";
    const font = size => '650 ' + size + 'px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    const maxSize = width * (lines.length === 1 ? .245 : .185);
    context.font = font(maxSize);
    const longest = Math.max(...lines.map(line => context.measureText(line).width), 1);
    const size = maxSize * Math.min(1, width / longest);
    context.font = font(size);
    lines.forEach((line, i) => context.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.12, width));
    context.restore();
  }
};
