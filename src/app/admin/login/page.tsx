"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";
import styles from "../admin.module.css";

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <div className={styles.page}>
      <div className={styles.centerScreen}>
        <form action={formAction} className={styles.card}>
          <h1 className={styles.title}>Semikolen Admin</h1>
          <p className={styles.subtitle}>Sign in to edit site content.</p>

          {state?.error && <div className={styles.error}>{state.error}</div>}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className={styles.input}
              autoFocus
              required
            />
          </div>

          <button type="submit" className={styles.button} disabled={pending}>
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
