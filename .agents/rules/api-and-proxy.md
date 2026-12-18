# Next.js 16 Proxy & Node.js API Rules

## Next.js 16 Request Proxy (`proxy.ts`)
- In Next.js 16, `proxy.ts` at the root directory replaces `middleware.ts`.
- Protected workspace routes must inspect `tiding_token` and `tiding_role` cookies.
- Unauthorized roles must be redirected to `/unauthorized` or their default home route based on `ROLE_ALLOWED_ROUTES`.

## Direct Node.js Backend API
- Do not create mock Next.js server route handlers under `app/api/*`.
- All network communication must use `apiClient` (`lib/api/client.ts`), which targets `NEXT_PUBLIC_API_URL`.
- Endpoints must be defined in `lib/api/endpoints/` matching the Postman collection.
- Handlers must manage automated token refresh on 401 Unauthorized via `POST /api/v1/auth/refresh-token`.

## State & Form Management
- Forms must use pure controlled state validated with Zod schemas (`lib/validators/`) without `react-hook-form`.
- Client global state uses Jotai atoms in `stores/`.
- Server cache and network mutations use TanStack Query in `queries/`.
