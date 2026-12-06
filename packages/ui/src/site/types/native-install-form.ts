import type { NATIVE_INSTALL_FORMS } from '../constants/native-install-forms';

/** A form of a native item's add command. */
export type NativeInstallForm = (typeof NATIVE_INSTALL_FORMS)[number];
