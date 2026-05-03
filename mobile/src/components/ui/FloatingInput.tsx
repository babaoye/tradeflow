import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';

interface FloatingInputProps extends TextInputProps {
  label: string;
  error?: string;
  showPasswordToggle?: boolean;
}

export function FloatingInput({
  label,
  error,
  showPasswordToggle = false,
  secureTextEntry,
  value,
  onFocus,
  onBlur,
  style,
  ...props
}: FloatingInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const labelAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  const hasValue = Boolean(value);

  useEffect(() => {
    Animated.timing(labelAnim, {
      toValue: isFocused || hasValue ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [isFocused, hasValue, labelAnim]);

  const labelTop = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 6],
  });

  const labelFontSize = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 11],
  });

  const labelColor = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#94a3b8', error ? '#ef4444' : isFocused ? '#6366f1' : '#94a3b8'],
  });

  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          error ? styles.inputContainerError : null,
        ]}
      >
        <Animated.Text
          style={[
            styles.label,
            { top: labelTop, fontSize: labelFontSize, color: labelColor as any },
          ]}
          numberOfLines={1}
        >
          {label}
        </Animated.Text>

        <TextInput
          style={[styles.input, style]}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={showPasswordToggle ? !showPassword : secureTextEntry}
          placeholderTextColor="transparent"
          placeholder=" "
          {...props}
        />

        {showPasswordToggle && (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            style={styles.eyeButton}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text style={styles.errorText} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 4,
  },
  inputContainer: {
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 10,
    minHeight: 60,
  },
  inputContainerFocused: {
    borderColor: '#6366f1',
    backgroundColor: '#fff',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  inputContainerError: {
    borderColor: '#ef4444',
  },
  label: {
    position: 'absolute',
    left: 16,
    fontFamily: 'System',
    fontWeight: '400',
    zIndex: 1,
  },
  input: {
    fontSize: 16,
    color: '#1e293b',
    padding: 0,
    margin: 0,
    fontFamily: 'System',
  },
  eyeButton: {
    position: 'absolute',
    right: 14,
    top: '50%',
    marginTop: -12,
  },
  eyeIcon: {
    fontSize: 18,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 4,
    fontFamily: 'System',
  },
});
