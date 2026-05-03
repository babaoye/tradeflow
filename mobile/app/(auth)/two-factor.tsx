import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { verify2fa } from '../../src/api/auth';
import { GradientButton } from '../../src/components/ui/GradientButton';

const OTP_LENGTH = 6;

export default function TwoFactorScreen() {
  const router = useRouter();
  const { tempToken, _setAuth } = useAuthStore();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const otpValue = digits.join('');

  // Auto-submit when all digits filled
  useEffect(() => {
    if (otpValue.length === OTP_LENGTH && !otpValue.includes('')) {
      handleVerify();
    }
  }, [otpValue]);

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    setError(null);

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      } else {
        const newDigits = [...digits];
        newDigits[index] = '';
        setDigits(newDigits);
      }
    }
  };

  const handleVerify = async () => {
    const code = digits.join('');
    if (code.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits');
      return;
    }

    if (!tempToken) {
      router.replace('/(auth)/login');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await verify2fa(tempToken, code);
      if (result.user && result.tokens) {
        _setAuth(result.user as any, result.business as any, result.tokens.accessToken);
        if (result.tokens.refreshToken) {
          const SecureStore = await import('expo-secure-store');
          await SecureStore.setItemAsync('refreshToken', result.tokens.refreshToken);
        }
        router.replace('/(tabs)');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid code. Please try again.';
      setError(msg);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={[styles.orb, styles.orb1]} />
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.formContainer}>
          <View style={styles.iconContainer}>
            <Feather name="shield" size={32} color="#8b5cf6" />
          </View>
          <Text style={styles.title}>Two-Factor Authentication</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code from your authenticator app.
          </Text>

          {/* OTP boxes */}
          <View
            style={styles.otpContainer}
            accessible={true}
            accessibilityLabel="One-time password input"
          >
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                style={[
                  styles.otpBox,
                  digit ? styles.otpBoxFilled : null,
                  error ? styles.otpBoxError : null,
                ]}
                value={digit}
                onChangeText={(val) => handleDigitChange(index, val)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                autoFocus={index === 0}
                accessibilityLabel={`Digit ${index + 1}`}
              />
            ))}
          </View>

          {error && (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          )}

          <GradientButton
            title={isLoading ? 'Verifying...' : 'Verify Code'}
            onPress={handleVerify}
            loading={isLoading}
            disabled={otpValue.length !== OTP_LENGTH}
            style={styles.verifyButton}
          />

          <Text style={styles.hint}>
            Code refreshes every 30 seconds in your authenticator app.
          </Text>

          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelText}>← Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orb1: {
    width: 200,
    height: 200,
    top: -80,
    right: -60,
    backgroundColor: 'rgba(99,102,241,0.2)',
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: 'rgba(199,210,254,0.9)',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingTop: 36,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconEmoji: {
    fontSize: 36,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.5,
    fontFamily: 'System',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    fontFamily: 'System',
  },
  otpContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  otpBox: {
    width: 46,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    fontFamily: 'System',
  },
  otpBoxFilled: {
    borderColor: '#6366f1',
    backgroundColor: '#f5f3ff',
  },
  otpBoxError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
    fontFamily: 'System',
  },
  verifyButton: {
    width: '100%',
    marginTop: 24,
    marginBottom: 16,
  },
  hint: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    fontFamily: 'System',
  },
  cancelButton: {
    paddingVertical: 10,
  },
  cancelText: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
});
