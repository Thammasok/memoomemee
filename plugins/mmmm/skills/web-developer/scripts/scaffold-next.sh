#!/usr/bin/env bash
# Scaffold a Next.js (App Router) + TypeScript + Tailwind project.
#
#   bash scaffold-next.sh my-app             # full: + Zod, server-only, Vitest, feature folders
#   bash scaffold-next.sh my-app --minimal   # what create-next-app gives, nothing added
#
# The framework's own generator writes the configuration, so it always matches the current
# Next.js version. This script only adds what every project here needs on top of it.

set -euo pipefail

APP_NAME="${1:-}"
MODE="${2:-full}"

if [[ -z "$APP_NAME" ]]; then
  echo "usage: bash scaffold-next.sh <app-name> [--minimal]" >&2
  exit 1
fi

if [[ -e "$APP_NAME" ]]; then
  echo "error: '$APP_NAME' already exists" >&2
  exit 1
fi

echo "==> Creating Next.js project: $APP_NAME"
npx --yes create-next-app@latest "$APP_NAME" \
  --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
cd "$APP_NAME"

if [[ "$MODE" == "--minimal" ]]; then
  echo "==> Done (minimal). Next: cd $APP_NAME && npm run dev"
  exit 0
fi

echo "==> Adding validation, server-only guard and class utilities"
npm install zod server-only clsx tailwind-merge class-variance-authority

echo "==> Adding test tooling"
# create-next-app pins an older @types/node than current Vitest accepts, so move it up with them.
npm install -D vitest @vitejs/plugin-react jsdom @types/node@latest \
  @testing-library/react @testing-library/user-event @testing-library/jest-dom

echo "==> Writing vitest.config.ts"
cat > vitest.config.ts <<'EOF'
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Unit and component tests: schemas, data-layer functions, Server Functions, Client Components.
// Async Server Components, caching and proxy.ts are tested end to end against a production build.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // 'server-only' throws outside the Next.js server; tests import server modules directly.
      'server-only': path.resolve(__dirname, './src/test/server-only.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
EOF

mkdir -p src/test src/lib src/features src/components/ui

cat > src/test/setup.ts <<'EOF'
import '@testing-library/jest-dom/vitest';
EOF

cat > src/test/server-only.ts <<'EOF'
// Stand-in for the 'server-only' package under Vitest.
export {};
EOF

echo "==> Writing src/lib/env.ts"
cat > src/lib/env.ts <<'EOF'
import 'server-only';
import { z } from 'zod';

// Server-side environment, validated once. Add a variable here before reading it anywhere.
// Only NEXT_PUBLIC_ variables reach the browser, and they are fixed into the bundle at build time.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export const env = schema.parse(process.env);
EOF

cat > src/lib/utils.ts <<'EOF'
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
EOF

cat > src/lib/utils.test.ts <<'EOF'
import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('lets a later class override an earlier one', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
  });
});
EOF

echo "==> Adding scripts"
npm pkg set scripts.typecheck="tsc --noEmit" scripts.test="vitest run" scripts.test:watch="vitest"

cat <<EOF

==> Done.

  cd $APP_NAME
  npm run dev          # development server
  npm run lint && npm run typecheck && npm run test && npm run build

Next steps:
  - shadcn/ui:  npx shadcn@latest init
  - End-to-end: npm init playwright@latest   (run it against 'npm run build && npm run start')
  - Record the choices in docs/overview/tech-stack.md
EOF
