import { createContext } from "react";

// Tạo context với giá trị mặc định
export const CourseCountContext = createContext({
  totalCourses: 0,
  setTotalCourses: () => {},
  courses: [],
  setCourses: () => {},
  refreshCourses: () => {}
});