const font = '"Myanmar Sangam MN", "Noto Sans Myanmar", Arial, sans-serif';

function drawChart(ctx, svg) {
  ctx.save();
  ctx.translate(90, 110);
  ctx.scale(600 / 420, 600 / 420);
  ctx.strokeStyle = '#554b38';
  ctx.lineWidth = 1.35;
  for (const path of svg.querySelectorAll('path')) ctx.stroke(new Path2D(path.getAttribute('d')));
  for (const line of svg.querySelectorAll('line')) {
    ctx.beginPath();
    ctx.moveTo(line.x1.baseVal.value, line.y1.baseVal.value);
    ctx.lineTo(line.x2.baseVal.value, line.y2.baseVal.value);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (const token of svg.querySelectorAll('text')) {
    ctx.font = token.getAttribute('font-size') + 'px ' + font;
    ctx.fillStyle = token.classList.contains('retro') ? '#a43949' : '#313337';
    ctx.fillText(token.textContent, Number(token.getAttribute('x')), Number(token.getAttribute('y')));
  }
  ctx.restore();
}

function drawTable(ctx, section, top) {
  ctx.fillStyle = '#184261';
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px ' + font;
  ctx.fillText(section.querySelector('h3').textContent, 90, top + 24);
  let y = top + 60;
  for (const row of section.querySelectorAll('tr')) {
    const height = row.querySelector('.chart-two-detail') ? 84 : 58;
    const width = 904 / (row.cells.length - 1);
    let x = 90;
    for (const cell of row.cells) {
      const w = cell.cellIndex === 0 ? 116 : width;
      ctx.strokeStyle = '#aaa';
      ctx.strokeRect(x, y, w, height);
      ctx.fillStyle = cell.classList.contains('retrograde') ? '#a43949' : '#22262c';
      ctx.textAlign = 'center';
      ctx.font = (cell.tagName === 'TH' ? 'bold ' : '') + (row.cells.length > 10 ? 14 : 16) + 'px ' + font;
      const detail = cell.querySelector('.chart-two-detail');
      ctx.fillText(cell.firstChild?.textContent || '', x + w / 2, y + height / 2 - (detail ? 15 : 0), w - 6);
      if (detail) ctx.fillText(detail.textContent, x + w / 2, y + height / 2 + 15, w - 6);
      x += w;
    }
    y += height;
  }
  return y;
}

export async function chartTwoCanvas(sheet) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 2840;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1200, 1420);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#101c2c';
  ctx.font = 'bold 43px ' + font;
  ctx.fillText(sheet.querySelector('h2').textContent, 600, 53);
  drawChart(ctx, sheet.querySelector('svg'));
  ctx.fillStyle = '#184261';
  ctx.textAlign = 'left';
  ctx.font = 'bold 32px ' + font;
  ctx.fillText(sheet.querySelector('.ios-chart-two-ruling h3').textContent, 736, 135, 374);
  sheet.querySelectorAll('.ios-chart-two-ruling-row').forEach((row, index) => {
    const y = 211 + 74 * index;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#313337';
    ctx.font = '19px ' + font;
    ctx.fillText(row.querySelector('dt').textContent, 736, y, 242);
    const value = row.querySelector('dd');
    ctx.fillStyle = value.classList.contains('retrograde') ? '#a43949' : '#1b2430';
    ctx.textAlign = 'right';
    ctx.font = 'bold 19px ' + font;
    ctx.fillText(value.textContent, 1110, y, 125);
  });
  const end = drawTable(ctx, sheet.querySelector('.chart-two-planets'), 730);
  drawTable(ctx, sheet.querySelector('.chart-two-cusps'), end + 14);
  return canvas;
}

export async function exportChartTwo(sheet) {
  const canvas = await chartTwoCanvas(sheet);
  const jpeg = canvas.toDataURL('image/jpeg', 0.96);
  if (!jpeg.startsWith('data:image/jpeg;base64,')) throw new Error('JPEG unavailable');
  if (window.AstroKAndroid) {
    if (!window.AstroKAndroid.saveChartJpeg) return 'update';
    return window.AstroKAndroid.saveChartJpeg(jpeg.split(',')[1]);
  }
  const link = document.createElement('a');
  link.download = 'AstroK-Chart2-' + Date.now() + '.jpg';
  link.href = jpeg;
  link.click();
  return 'download';
}
