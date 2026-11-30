import { Link } from 'react-router';

// The prototype's word mark: "Grad" upright, "Studio" in italic, Playfair Display.
export default function Logo() {
  return (
    <Link to="/" className="pub-logo">
      Grad<span className="pub-logo-italic">Studio</span>
    </Link>
  );
}
