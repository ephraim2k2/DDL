import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  hashPassword,
  sanitizeAccount,
  verifyPassword,
} from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import { readPortalDb, writePortalDb, type AdminAccount } from "@/lib/serverDb";

export async function GET() {
  const me = await getAuthenticatedAdmin();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const db = await readPortalDb();
  return NextResponse.json({
    currentUser: sanitizeAccount(me),
    accounts: db.adminAccounts.map(sanitizeAccount),
  });
}

export async function POST(request: NextRequest) {
  const me = await getAuthenticatedAdmin();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (me.role !== "owner") {
    return NextResponse.json(
      { error: "Only the primary owner account can create admin accounts." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password?.trim() ?? "";

    if (!name || !email || password.length < 12 || password.toLowerCase() === "ddl1969") {
      return NextResponse.json(
        {
          error:
            "Full name, valid email, and a strong password of at least 12 characters are required.",
        },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    if (db.adminAccounts.some((acc) => acc.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "An admin account with that email already exists." },
        { status: 409 }
      );
    }

    const newAccount: AdminAccount = {
      id: `admin-${Date.now()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: "admin",
      createdAt: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    db.adminAccounts.push(newAccount);
    await writePortalDb(db);
    await recordAuditLog({
      admin: me,
      action: "admin.create",
      targetType: "admin_account",
      targetId: newAccount.id,
      summary: `Created admin account ${newAccount.email}`,
    });

    return NextResponse.json(
      { account: sanitizeAccount(newAccount) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const me = await getAuthenticatedAdmin();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = body.currentPassword?.trim() ?? "";
    const newPassword = body.newPassword?.trim() ?? "";

    if (
      !currentPassword ||
      newPassword.length < 12 ||
      newPassword.toLowerCase() === "ddl1969"
    ) {
      return NextResponse.json(
        {
          error:
            "Current password and a strong new password of at least 12 characters are required.",
        },
        { status: 400 }
      );
    }

    const currentValid = verifyPassword(currentPassword, me.passwordHash);

    if (!currentValid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const idx = db.adminAccounts.findIndex((acc) => acc.id === me.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    db.adminAccounts[idx].passwordHash = hashPassword(newPassword);
    await writePortalDb(db);

    return NextResponse.json({ updated: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid password update payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const me = await getAuthenticatedAdmin();
  if (!me) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (me.role !== "owner") {
    return NextResponse.json(
      { error: "Only the primary owner can delete created admin accounts." },
      { status: 403 }
    );
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing account 'id' query parameter." },
      { status: 400 }
    );
  }

  const db = await readPortalDb();
  const target = db.adminAccounts.find((acc) => acc.id === id);
  if (!target) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (target.role === "owner") {
    return NextResponse.json(
      { error: "The primary owner account cannot be deleted." },
      { status: 403 }
    );
  }

  db.adminAccounts = db.adminAccounts.filter((acc) => acc.id !== id);
  await writePortalDb(db);
  await recordAuditLog({
    admin: me,
    action: "admin.delete",
    targetType: "admin_account",
    targetId: id,
    summary: `Deleted admin account ${target.email}`,
  });

  return NextResponse.json({ deletedId: id });
}
