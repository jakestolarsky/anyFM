import { defineEnvVars } from '@sveltejs/kit/env';

const optional = { schema: (value: string | undefined) => value };

export const variables = defineEnvVars({
  NAVIDROME_URL: optional,
  NAVIDROME_USER: optional,
  NAVIDROME_PASSWORD: optional
});
