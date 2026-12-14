const digits = 'không một hai ba bốn năm sáu bảy tám chín'.split(' ');
const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

export function amountInWords(amount) {
  if (amount === 0) return 'Không đồng.';
  const words = [];
  const groups = String(amount).match(/\d{1,3}(?=(?:\d{3})*$)/g);
  groups.forEach((group, index) => {
    if (!Number(group)) return;
    const [hundreds, tens, ones] = group.padStart(3, '0').split('').map(Number);
    if (hundreds || index) words.push(digits[hundreds], 'trăm');
    if (tens > 1) words.push(digits[tens], 'mươi');
    else if (tens) words.push('mười');
    else if (ones && (hundreds || index)) words.push('lẻ');
    if (ones)
      words.push(ones === 1 && tens > 1 ? 'mốt' : ones === 5 && tens ? 'lăm' : digits[ones]);
    if (index < groups.length - 1) words.push(units[groups.length - index - 1]);
  });
  const text = words.join(' ');
  return text[0].toUpperCase() + text.slice(1) + ' đồng.';
}
