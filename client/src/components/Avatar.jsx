// A round badge with the first letter of the given name (the last word of a Vietnamese
// name). It is decoration: the name is always written next to it, and no photo is used.
function initialOf(name) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /\p{L}/u.test(word));
  const given = words[words.length - 1] ?? name;
  return given.charAt(0).toLocaleUpperCase('vi');
}

export default function Avatar({ name }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initialOf(name)}
    </span>
  );
}
