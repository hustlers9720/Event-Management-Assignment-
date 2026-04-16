import taskSchema from "../models/taskSchema.js";
import userSchema from "../models/userSchema.js";

export const createTask = async (req, res) => {
    try {
        const { userId, title, description } = req.body;
        const targetUserId = req.user.role === "admin" && userId ? userId : req.user.id;

        if (!title) {
            return res.status(400).json({ message: "Title is required" });
        }
        const user = await userSchema.findById(targetUserId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const task = await taskSchema.create({
            title,
            description,
            user: targetUserId,
            name: user.name
        });

        res.status(201).json(task);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const getTasks = async (req, res) => {
    try {
        const { userId } = req.params;
        const isAdmin = req.user.role === "admin";
        const isOwner = req.user.id === userId;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({ message: "Access denied" });
        }

        const tasks = await taskSchema.find({ user: userId });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const getMyTasks = async (req, res) => {
    try {
        const tasks = await taskSchema.find({ user: req.user.id });
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const getAllTasks = async (req, res) => {
    try {
        const tasks = await taskSchema.find().populate("user", "name email role");
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const getTaskById = async (req, res) => {
    try {
        const { id } = req.params;
        const task = await taskSchema.findById(id).populate("user", "name email role");

        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        const isAdmin = req.user.role === "admin";
        const isOwner = task.user?._id
            ? task.user._id.toString() === req.user.id
            : task.user.toString() === req.user.id;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({ message: "Access denied" });
        }

        res.json(task);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const updateTask = async (req, res) => {
    try {
        const { id } = req.params; // taskId
        const existingTask = await taskSchema.findById(id);

        if (!existingTask) {
            return res.status(404).json({ message: "Task not found" });
        }

        const isAdmin = req.user.role === "admin";
        const isOwner = existingTask.user.toString() === req.user.id;

        if (!isAdmin && !isOwner) {
            return res.status(403).json({ message: "Access denied" });
        }

        const updates = {
            title: req.body.title ?? existingTask.title,
            description: req.body.description ?? existingTask.description
        };

        if (isAdmin && req.body.userId && req.body.userId !== existingTask.user.toString()) {
            const targetUser = await userSchema.findById(req.body.userId);

            if (!targetUser) {
                return res.status(404).json({ message: "Target user not found" });
            }

            updates.user = targetUser._id;
            updates.name = targetUser.name;
        }

        const task = await taskSchema.findByIdAndUpdate(
            id,
            updates,
            { new: true }
        );

        res.json(task);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params; // taskId
    const task = await taskSchema.findById(id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const isAdmin = req.user.role === "admin";
    const isOwner = task.user.toString() === req.user.id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: "Access denied" });
    }

    await taskSchema.findByIdAndDelete(id);

    res.json({ message: "Task Deleted Successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
