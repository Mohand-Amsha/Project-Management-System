import Constants from "expo-constants";

/** The address of the dev server that served this app, e.g. "192.168.1.20" (only set while developing). */
const devServerHost = (): string | null => {
  const hostUri = Constants.expoConfig?.hostUri;
  return hostUri ? hostUri.split(":")[0] : null;
};

/**
 * Where the backend lives.
 * 1. EXPO_PUBLIC_API_URL from .env wins, if you set it.
 * 2. While developing, the Mac that runs Metro also runs the backend, so we reuse its address with port 5050.
 *    That is why "localhost" is never needed on a real phone.
 * 3. Otherwise localhost (fine for the iOS simulator).
 */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  (devServerHost() ? `http://${devServerHost()}:5050` : "http://localhost:5050");