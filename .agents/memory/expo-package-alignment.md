---
name: Expo package alignment
description: Versioning constraint for dependencies coupled to the project's Expo SDK.
---

Use the exact versions reported by `npx expo install --check` for Expo-coupled packages such as React, React DOM, and React Native modules. A caret range can resolve a newer patch that passes TypeScript and bundling but is still outside Expo's expected version set.

**Why:** Expo SDK 58 reported React 19.3.1 and react-native-svg 15.16.1 as mismatched even though the app bundled; its expected versions were React 19.3.0 and react-native-svg 15.16.0.

**How to apply:** Before committing dependency changes, run Expo's compatibility check and keep package manifests/lockfile aligned with its expected versions.
