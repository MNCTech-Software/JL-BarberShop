import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setAdminSessionCookie, signAdminToken } from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = adminLoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Credenciais inválidas." },
        { status: 400 }
      );
    }

    let matchedUser = null;

    if (parsed.data.mode === "password") {
      const user = await prisma.adminUser.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });
      if (user && (await bcrypt.compare(parsed.data.password, user.passwordHash))) {
        matchedUser = user;
      }
    } else {
      const adminsWithPin = await prisma.adminUser.findMany({
        where: { pinHash: { not: null } },
      });
      for (const admin of adminsWithPin) {
        if (admin.pinHash && (await bcrypt.compare(parsed.data.pin, admin.pinHash))) {
          matchedUser = admin;
          break;
        }
      }
    }

    if (!matchedUser) {
      return NextResponse.json(
        { error: "Credenciais inválidas. Verifique seus dados e tente novamente." },
        { status: 401 }
      );
    }

    const token = await signAdminToken({
      sub: matchedUser.id,
      email: matchedUser.email,
      name: matchedUser.name,
      role: matchedUser.role,
    });

    await setAdminSessionCookie(token);

    return NextResponse.json({
      user: {
        id: matchedUser.id,
        name: matchedUser.name,
        email: matchedUser.email,
        role: matchedUser.role,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json({ error: "Erro ao realizar login." }, { status: 500 });
  }
}
