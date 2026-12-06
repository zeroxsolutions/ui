import type { ReactNode } from 'react';

import { Button } from '@/registry/bases/base-ui/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/registry/bases/base-ui/ui/dialog';
import { Input } from '@/registry/bases/base-ui/ui/input';
import { Label } from '@/registry/bases/base-ui/ui/label';

/** A button that opens a profile form of a name and a username, with cancel and save. */
function DialogDemo(): ReactNode {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Make changes to your profile here. Click save when you're done.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <Label htmlFor="dialog-demo-name">Name</Label>
            <Input id="dialog-demo-name" defaultValue="Pedro Duarte" />
          </div>
          <div className="flex flex-col gap-3">
            <Label htmlFor="dialog-demo-username">Username</Label>
            <Input id="dialog-demo-username" defaultValue="@peduarte" />
          </div>
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose render={<Button />}>Save changes</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { DialogDemo };
