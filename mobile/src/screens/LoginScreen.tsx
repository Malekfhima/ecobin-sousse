import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Button, ErrorBox, Field, Screen } from '@/components/ui';
import { apiUrl, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { login, register } = useSession();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password || (registering && !name.trim())) return setError('Remplissez tous les champs.');
    setError(null);
    setLoading(true);
    try {
      await (registering ? register(name, email, password) : login(email, password));
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.logo}><Ionicons name="leaf" size={30} color={colors.onColor} /></View>
          <Text accessibilityRole="header" style={styles.title}>EcoSousse</Text>
          <Text style={styles.subtitle}>{registering ? 'Créez votre compte habitant.' : 'Connectez-vous à votre espace habitant.'}</Text>
        </View>
        <ErrorBox message={error} />
        {registering && <Field label="Nom complet" autoComplete="name" value={name} onChangeText={setName} />}
        <Field label="E-mail" autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field
          label="Mot de passe"
          hint={registering ? '6 caractères minimum.' : undefined}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={registering ? 'new-password' : 'current-password'}
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
        />
        <Button label={registering ? 'Créer mon compte' : 'Se connecter'} loading={loading} onPress={submit} />
        {!registering && (
          <Button variant="link" label="Mot de passe oublié ?" onPress={() => navigation.navigate('MotDePasseOublie', { email: email.trim() })} />
        )}
        <Button
          variant="link"
          label={registering ? 'J’ai déjà un compte' : 'Créer un compte'}
          onPress={() => {
            setRegistering(!registering);
            setError(null);
          }}
        />
        {__DEV__ && <Text style={styles.server}>Serveur : {apiUrl}</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingVertical: 24, paddingHorizontal: 8 },
  header: { alignItems: 'center', gap: 6, marginBottom: 12 },
  logo: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  server: { textAlign: 'center', fontSize: 12, color: colors.textMuted },
});
