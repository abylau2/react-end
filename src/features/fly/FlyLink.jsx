import { Link, useViewTransitionState } from 'react-router-dom';

/**
 * A link to an object page whose eyepiece picture flies into the big eyepiece there.
 * While the browser transition runs, the picture inside this link carries the shared name `obj-ep`.
 */
export default function FlyLink({ object, children, className = '', ...rest }) {
  const to = `/catalog/${object.id}`;
  const flying = useViewTransitionState(to);
  const preview = { id: object.id, name: object.name, image: object.image, type: object.type, number: object.number };
  return (
    <Link to={to} viewTransition state={{ fly: true, preview }} className={`${className} ${flying ? 'is-flying' : ''}`} {...rest}>
      {children}
    </Link>
  );
}
