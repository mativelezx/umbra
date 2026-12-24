import { PasswordRecoveryForm } from '@/components/auth/PasswordRecoveryForm';

export const metadata = { title: 'Elegir una contraseña nueva' };

export default function ResetPasswordPage() {
  return <PasswordRecoveryForm mode="reset" />;
}
