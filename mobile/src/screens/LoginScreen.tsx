import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { api, setToken } from '../lib/api';

export default function LoginScreen({ navigation }: any) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'citizen' | 'admin'>('citizen');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('citizen@sousse.tn');
  const [password, setPassword] = useState('citizen123');
  const [loading, setLoading] = useState(false);

  const doLogin = async () => {
    if (!email || !password) { Alert.alert('Erreur', 'Veuillez remplir tous les champs.'); return; }
    setLoading(true);
    try {
      const res: any = await api.post('/api/v1/auth/login', { email: email.trim(), password });
      if (res?.token) setToken(res.token);
      navigation.replace('Main');
    } catch (e) {
      Alert.alert('Erreur', 'Identifiants incorrects ou serveur indisponible.');
    } finally {
      setLoading(false);
    }
  };

  const doRegister = async () => {
    if (!name || !email || !password) { Alert.alert('Erreur', 'Veuillez remplir tous les champs.'); return; }
    setLoading(true);
    try {
      const res: any = await api.post('/api/v1/auth/register', { email: email.trim(), password, name, role: 'citizen' });
      if (res?.token) setToken(res.token);
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert('Erreur', 'Inscription impossible (e-mail déjà utilisé ?).');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>EcoSousse Citoyen</Text>
      <Text style={styles.subtitle}>{mode === 'login' ? 'Accédez à votre espace citoyen.' : 'Créez votre compte citoyen.'}</Text>
      {mode === 'login' && (
        <View style={styles.roleRow}>
          <TouchableOpacity style={[styles.roleBtn, role === 'citizen' && styles.roleBtnActive]} onPress={() => setRole('citizen')}>
            <Text style={[styles.roleText, role === 'citizen' && styles.roleTextActive]}>Citoyen</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.roleBtn, role === 'admin' && styles.roleBtnActive]} onPress={() => setRole('admin')}>
            <Text style={[styles.roleText, role === 'admin' && styles.roleTextActive]}>Municipalité</Text>
          </TouchableOpacity>
        </View>
      )}
      {mode === 'register' && (
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nom complet" />
      )}
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="E-mail" autoCapitalize="none" />
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Mot de passe" secureTextEntry />
      <TouchableOpacity style={styles.button} onPress={mode === 'login' ? doLogin : doRegister} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{mode === 'login' ? 'Se connecter' : "S'inscrire"}</Text>}
      </TouchableOpacity>
      <TouchableOpacity style={styles.switchBtn} onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
        <Text style={styles.switchText}>{mode === 'login' ? "Pas de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#F8FAFC' },
  title: { fontSize: 24, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#475569', marginBottom: 24 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  roleBtn: { flex: 1, padding: 12, borderRadius: 10, backgroundColor: '#E2E8F0', alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#16A34A' },
  roleText: { color: '#0F172A', fontWeight: '600' },
  roleTextActive: { color: '#fff' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 14, marginBottom: 12, fontSize: 15 },
  button: { backgroundColor: '#16A34A', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  switchBtn: { marginTop: 12, alignItems: 'center' },
  switchText: { color: '#16A34A', fontWeight: '600' },
});