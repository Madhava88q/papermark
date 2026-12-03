import { NextRequest, NextResponse } from "next/server";

import prisma from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { teamId: string; id: string } },
) {
  const { id: dataroomId } = params;

  try {
    const result = await prisma.link.deleteMany({
      where: {
        dataroomId,
        deletedAt: { not: null },
      },
    });

    return NextResponse.json({ deletedCount: result.count }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to clean up dataroom links" },
      { status: 500 },
    );
  }
}
