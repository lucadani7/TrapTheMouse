import client from 'Frontend/generated/connect-client.default';

type TokenGetter = () => Promise<string | null>;

let activeTokenGetter: TokenGetter | null = null;
let middlewareRegistered = false;

export function registerClerkTokenGetter(getter: TokenGetter | null) {
  activeTokenGetter = getter;

  if (!middlewareRegistered) {
    middlewareRegistered = true;
    client.middlewares.push(async (context, next) => {
      if (activeTokenGetter) {
        try {
          const token = await activeTokenGetter();
          if (token) {
            context.request.headers.set('Authorization', `Bearer ${token}`);
          }
        } catch {
          // Proceed unauthenticated if token fetch fails
        }
      }
      return next(context);
    });
  }
}
