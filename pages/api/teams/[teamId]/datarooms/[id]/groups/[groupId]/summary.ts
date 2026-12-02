import { NextApiRequest, NextApiResponse } from "next";

import { authOptions } from "@/pages/api/auth/[...nextauth]";
import { getServerSession } from "next-auth/next";

import { errorhandler } from "@/lib/errorHandler";
import prisma from "@/lib/prisma";
import { CustomUser } from "@/lib/types";
import { log } from "@/lib/utils";

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).end("Unauthorized");
  }

  const {
    teamId,
    id: dataroomId,
    groupId,
  } = req.query as {
    teamId: string;
    id: string;
    groupId: string;
  };
  const userId = (session.user as CustomUser).id;

  try {
    const teamAccess = await prisma.userTeam.findUnique({
      where: {
        userId_teamId: {
          userId: userId,
          teamId: teamId,
        },
      },
    });

    if (!teamAccess) {
      return res.status(403).end("Unauthorized to access this team");
    }

    const group = await prisma.viewerGroup.findUnique({
      where: {
        id: groupId,
        dataroomId: dataroomId,
        teamId: teamId,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!group) {
      return res.status(404).end("Group not found");
    }

    const linkCount = await prisma.link.count({
      where: {
        groupId: groupId,
        dataroomId: dataroomId,
        teamId: teamId,
        deletedAt: null,
      },
    });

    return res.status(200).json({
      groupId: group.id,
      name: group.name,
      linkCount,
    });
  } catch (error) {
    log({
      message: `Failed to get summary for group: _${groupId}_ in dataroom: _${dataroomId}_. \n\n ${error} \n\n*Metadata*: \`{teamId: ${teamId}, userId: ${userId}}\``,
      type: "error",
    });
    errorhandler(error, res);
  }
}
