import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, ErrorBox, Field, Screen } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/theme';
import type { StackParams } from '@/types';

export default function ForgotPasswordScreen({ route }: NativeStackScreenProps<StackParams, 'MotDePasseOublie'>) {
  const { login } = useSession();
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim()) return setError('Saisissez votre e-mail.');
    if (sent && code.length !== 6) return setError('Le code contient 6 chiffres.');
    if (sent && password.length < 6) return setError('Le nouveau mot de passe doit faire 6 caractères minimum.');
    setError(null);
    setLoading(true);
    try {
      if (sent) {
        await api.post('/auth/reset-password', { email: email.trim(), code, new_password: password });
        await login(email, password); // la session ouverte remplace cet ecran
        return;
      }
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    }
    setLoading(false);
  };

  return (
    <Screen edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.text}>
          {sent
            ? `Si un compte utilise ${email.trim()}, un code vient d’y être envoyé. Il est valable 15 minutes.`
            : 'Saisissez l’e-mail de votre compte. Vous recevrez un code pour choisir un nouveau mot de passe.'}
        </Text>
        <ErrorBox message={error} />
        {sent ? (
          <>
            <Field
              key="code"
              label="Code reçu par e-mail"
              hint="Pensez à regarder dans les courriers indésirables."
              keyboardType="number-pad"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            />
            <Field
              label="Nouveau mot de passe"
              hint="6 caractères minimum."
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={submit}
            />
          </>
        ) : (
          <Field key="email" label="E-mail" autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} onSubmitEditing={submit} />
        )}
        <Button label={sent ? 'Changer le mot de passe' : 'Recevoir un code'} loading={loading} onPress={submit} />
        {sent && (
          <Button
            variant="link"
            label="Demander un autre code"
            onPress={() => {
              setSent(false);
              setCode('');
              setError(null);
            }}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingVertical: 24, paddingHorizontal: 8 },
  text: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
});
