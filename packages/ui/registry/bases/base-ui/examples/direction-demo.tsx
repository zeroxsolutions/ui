'use client';

import { useState, type ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/registry/bases/base-ui/ui/card';
import { DirectionProvider } from '@/registry/bases/base-ui/ui/direction';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Label } from '@/registry/bases/base-ui/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/registry/bases/base-ui/ui/toggle-group';

const TRANSLATIONS = {
  en: {
    dir: 'ltr',
    language: 'English',
    title: 'Login to your account',
    description: 'Enter your email below to login to your account',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot your password?',
    login: 'Login',
  },
  ar: {
    dir: 'rtl',
    language: 'العربية',
    title: 'تسجيل الدخول إلى حسابك',
    description: 'أدخل بريدك الإلكتروني أدناه لتسجيل الدخول إلى حسابك',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    login: 'تسجيل الدخول',
  },
} as const satisfies Record<string, { dir: 'ltr' | 'rtl' } & Record<string, string>>;

type Language = keyof typeof TRANSLATIONS;

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ar';
}

/** A login card in English or Arabic, which a toggle group switches, laid out in the language's direction. */
function DirectionDemo(): ReactNode {
  const [language, setLanguage] = useState<Language>('ar');
  const t = TRANSLATIONS[language];

  return (
    <div className="flex w-full flex-col items-start gap-4">
      <ToggleGroup
        value={[language]}
        onValueChange={([next]) => {
          if (isLanguage(next)) setLanguage(next);
        }}
        variant="outline"
        spacing={0}
        aria-label="Language"
      >
        {(Object.keys(TRANSLATIONS) as Language[]).map((key) => (
          <ToggleGroupItem key={key} value={key}>
            {TRANSLATIONS[key].language}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <DirectionProvider direction={t.dir}>
        <div dir={t.dir} className="w-full max-w-sm">
          <Card>
            <CardHeader>
              <CardTitle>{t.title}</CardTitle>
              <CardDescription>{t.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="direction-demo-email">{t.email}</Label>
                  <Input id="direction-demo-email" type="email" placeholder="m@example.com" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="direction-demo-password">{t.password}</Label>
                    <a href="#" className="ms-auto text-sm underline-offset-4 hover:underline">
                      {t.forgotPassword}
                    </a>
                  </div>
                  <Input id="direction-demo-password" type="password" />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button className="w-full">{t.login}</Button>
            </CardFooter>
          </Card>
        </div>
      </DirectionProvider>
    </div>
  );
}

export { DirectionDemo };
