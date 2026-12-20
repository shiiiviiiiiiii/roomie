import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTitle } from '../lib/useTitle';
import AuthLayout from '../components/AuthLayout';
import { Field } from '../components/ui';

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', occupation: '', gender: '' });
  const { signup } = useAuth();
  useTitle('Sign up');

  const input = (k, props = {}) => (
    <input className="input" value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} {...props} />
  );

  return (
    <AuthLayout
      title="Create your account"
      intro="Free forever. Post rooms, chat and book visits."
      aside="Good flats start with good flatmates."
      submitLabel="Create account"
      onSubmit={() => signup(form)}
      footer={<>Already have an account? <Link to="/login" className="text-link">Log in</Link></>}
    >
      <Field label="Full name">{input('name', { required: true, autoComplete: 'name' })}</Field>
      <Field label="Email">{input('email', { type: 'email', required: true, autoComplete: 'email' })}</Field>
      <Field label="Password" hint="At least 6 characters.">
        {input('password', { type: 'password', required: true, minLength: 6, autoComplete: 'new-password' })}
      </Field>
      <div className="form-row">
        <Field label="Phone (optional)">{input('phone', { type: 'tel', autoComplete: 'tel', placeholder: '+91' })}</Field>
        <Field label="Job (optional)">{input('occupation', { autoComplete: 'organization-title' })}</Field>
      </div>
    </AuthLayout>
  );
}
