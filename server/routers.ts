import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  updates: router({
    list: protectedProcedure.query(({ ctx }) =>
      db.getUserUpdates(ctx.user.id)
    ),
    create: protectedProcedure
      .input(z.object({
        category: z.enum(["common", "intermediate", "important"]),
        description: z.string().min(1),
      }))
      .mutation(({ ctx, input }) =>
        db.createUpdate(ctx.user.id, input.category, input.description)
      ),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        description: z.string().optional(),
        completed: z.boolean().optional(),
      }))
      .mutation(({ ctx, input }) =>
        db.updateUpdate(input.id, ctx.user.id, {
          description: input.description,
          completed: input.completed,
        })
      ),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) =>
        db.deleteUpdate(input.id, ctx.user.id)
      ),
    toggleComplete: protectedProcedure
      .input(z.object({
        id: z.number(),
        completed: z.boolean(),
      }))
      .mutation(({ ctx, input }) =>
        db.updateUpdate(input.id, ctx.user.id, { completed: input.completed })
      ),
  }),
});

export type AppRouter = typeof appRouter;
