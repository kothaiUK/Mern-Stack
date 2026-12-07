const mongoose = require("mongoose");
const Employee = require("../models/employee");

const isValidEmployeeId = (id) => mongoose.isValidObjectId(id);

const getErrorStatus = (error) => {
  if (error.name === "ValidationError") {
    return 400;
  }

  if (error.code === 11000) {
    return 409;
  }

  return 500;
};

const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find();
    res.status(200).json(employees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getEmployeeById = async (req, res) => {
  if (!isValidEmployeeId(req.params.id)) {
    return res.status(400).json({ message: "Invalid employee id" });
  }

  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createEmployee = async (req, res) => {
  try {
    const employee = await Employee.create(req.body);
    res.status(201).json(employee);
  } catch (error) {
    res.status(getErrorStatus(error)).json({ message: error.message });
  }
};

const updateEmployee = async (req, res) => {
  if (!isValidEmployeeId(req.params.id)) {
    return res.status(400).json({ message: "Invalid employee id" });
  }

  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json(employee);
  } catch (error) {
    res.status(getErrorStatus(error)).json({ message: error.message });
  }
};

const deleteEmployee = async (req, res) => {
  if (!isValidEmployeeId(req.params.id)) {
    return res.status(400).json({ message: "Invalid employee id" });
  }

  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.status(200).json({ message: "Employee deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};