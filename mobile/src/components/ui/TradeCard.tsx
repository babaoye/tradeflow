import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface TradeCardProps {
  value: string;
  label: string;
  icon: string;
  selected: boolean;
  onSelect: (value: string) => void;
}

export function TradeCard({ value, label, icon, selected, onSelect }: TradeCardProps) {
  return (
    <TouchableOpacity
      onPress={() => onSelect(value)}
      style={[styles.card, selected && styles.cardSelected]}
      activeOpacity={0.75}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} trade type`}
    >
      {selected && (
        <View style={styles.checkmark}>
          <Feather name="check" size={10} color="#fff" />
        </View>
      )}
      <Feather name={icon as any} size={24} color={selected ? "#fff" : "#64748b"} />
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 90,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    gap: 6,
    marginRight: 10,
    position: 'relative',
  },
  cardSelected: {
    borderColor: '#6366f1',
    backgroundColor: '#6366f1',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  checkmark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  icon: {
    fontSize: 26,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    fontFamily: 'System',
  },
  labelSelected: {
    color: '#fff',
  },
});
