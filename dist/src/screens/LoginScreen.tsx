import React, { useState } from "react";
import { View } from "@/components/ui/view";
import { Text } from "@/components/ui/text";
import { Input, InputField } from "@/components/ui/input";
import { Button, ButtonText } from "@/components/ui/button";
import { signInError, useUserStore } from "../store/UserStore";

export default function LoginScreen({ goToRegister }) {
  const { login } = useUserStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
    } catch (e) {
      setError(signInError(e));
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 justify-center items-center bg-background-50 p-6">
      <Input className="rounded mb-4 w-64">
        <InputField
          placeholder="Email"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
        />
      </Input>

      <Input className="rounded mb-4 w-64">
        <InputField
          placeholder="Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          onSubmitEditing={handleLogin}
        />
      </Input>

      {error ? <Text className="w-64 text-center text-typography-950">{error}</Text> : null}

      <Button className="bg-secondary-500 m-[25px]" onPress={handleLogin} isDisabled={busy || !email.trim() || !password} action="primary" variant="solid" size="xl">
        <ButtonText className="text-typography-950 font-bold">{busy ? "Logging in..." : "Login"}</ButtonText>
      </Button>

      {/* Bottom navigation */}
      <Button className="" onPress={goToRegister}>
        <ButtonText className="text-secondary-500">Don't have an account?</ButtonText>
      </Button>
    </View>
  );
}
