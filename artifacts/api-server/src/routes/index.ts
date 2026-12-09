import { Router, type IRouter } from "express";
import healthRouter from "./health";
import communeRouter from "./commune";
import importsRouter from "./imports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(communeRouter);
router.use(importsRouter);

export default router;
