import { Link, type LinkProps } from 'react-router-dom';
import cls from './Button.module.css';

export default function ActionLink({
  variant = 'filled',
  className,
  ...props
}: LinkProps & { variant?: 'filled' | 'outlined' }) {
  return (
    <Link
      {...props}
      className={`${cls.button} ${cls[variant]} ${cls.actionLink} ${className ?? ''}`}
    />
  );
}
