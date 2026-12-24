import { PasswordRecoveryForm } from '@/components/auth/PasswordRecoveryForm';

export const metadata = { title: 'Recuperar el acceso' };

export default function ForgotPasswordPage() {
  return <PasswordRecoveryForm mode="request" />;
}
