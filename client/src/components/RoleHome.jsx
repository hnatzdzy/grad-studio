import { useAuth } from '../auth/useAuth.js';

// The empty home of a role, until its screens are added. The name comes from the API.
export default function RoleHome({ title }) {
  const { user } = useAuth();
  return (
    <section>
      <h1>{title}</h1>
      <p>Xin chào, {user.name}.</p>
    </section>
  );
}
