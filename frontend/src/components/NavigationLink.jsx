import Link from 'next/link';

/**
 * Simple NavigationLink component
 */
const NavigationLink = ({ href, children, ...props }) => {
  return (
    <Link href={href} prefetch {...props}>
      {children}
    </Link>
  );
};

export default NavigationLink;
