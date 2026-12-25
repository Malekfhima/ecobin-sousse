import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BIN_STATUS, formatDistance } from '../lib/labels';
import { colors } from '../theme';
import type { Bin } from '../types';
import { Badge, Card, IconButton } from './ui';

export function BinRow({ bin }: { bin: Bin }) {
  const navigation = useNavigation();
  const details = [bin.distance_m !== undefined && formatDistance(bin.distance_m), bin.waste_type, `${Math.round(bin.fill_pct)} %`];
  return (
    <Card style={styles.row}>
      <View style={styles.info}>
        <Text style={styles.address}>{bin.address}</Text>
        <Text style={styles.meta}>{details.filter(Boolean).join(' · ')}</Text>
        <Badge tone={BIN_STATUS[bin.status]} />
      </View>
      <IconButton
        icon="navigate-outline"
        label={`Itinéraire vers ${bin.address}`}
        onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${bin.lat},${bin.lng}`)}
      />
      <IconButton
        icon="megaphone-outline"
        label={`Signaler un problème sur ${bin.address}`}
        onPress={() => navigation.navigate('Main', { screen: 'Signaler', params: { binId: bin.id } })}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { flex: 1, gap: 6 },
  address: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
});
