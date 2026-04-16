import express from "express";
import {
    createTask,
    deleteTask,
    getAllTasks,
    getMyTasks,
    getTaskById,
    getTasks,
    updateTask
} from "../controller/taskController.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import roleMiddleware from "../middlewares/roleMiddleware.js";

const taskRouter = express.Router();

taskRouter.use(authMiddleware);

taskRouter.post("/", createTask);
taskRouter.get("/my-tasks", getMyTasks);
taskRouter.get("/admin/all", roleMiddleware("admin"), getAllTasks);
taskRouter.get("/user/:userId", getTasks); 
taskRouter.get("/:id", getTaskById);
taskRouter.put("/:id", updateTask);
taskRouter.delete("/:id", deleteTask);

export default taskRouter;
