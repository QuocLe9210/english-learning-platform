'use client'
import React, { useState, useEffect } from 'react'
import SideBar from './_components/SideBar'
import DashboardHeader from './_components/DashboardHeader'
import { CourseCountContext } from '../_context/CourseCountContext'
import { useUser } from "@clerk/nextjs"

function DashboardLayout({ children }) {
  const [totalCourses, setTotalCourses] = useState(0);
  const [courses, setCourses] = useState([]);
  const { user, isLoaded } = useUser();

  // Fetch courses từ API khi component mount
  useEffect(() => {
    console.log("🔄 Layout mounted, isLoaded:", isLoaded, "user:", user?.primaryEmailAddress?.emailAddress);
    
    if (isLoaded && user) {
      fetchCourses();
    }
  }, [isLoaded, user]);

  const fetchCourses = async () => {
    try {
      const userEmail = user?.primaryEmailAddress?.emailAddress;
      
      if (!userEmail) {
        console.error("❌ Không tìm thấy email người dùng");
        return;
      }

      console.log("📚 Layout: Fetching courses for:", userEmail);

      const response = await fetch("/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          createdBy: userEmail,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const coursesList = data.result || [];

      console.log("✅ Layout: Courses fetched:", coursesList.length);
      console.log("📊 Layout: Setting totalCourses to:", coursesList.length);

      // CẬP NHẬT STATE
      setCourses(coursesList);
      setTotalCourses(coursesList.length);

      // Log để kiểm tra
      console.log("✅ Layout: State updated - totalCourses:", coursesList.length);

    } catch (error) {
      console.error('❌ Layout: Lỗi tải khóa học:', error);
    }
  };

  // Hàm refresh để gọi lại khi cần
  const refreshCourses = () => {
    console.log("🔄 Refreshing courses...");
    fetchCourses();
  };

  // Log context value
  useEffect(() => {
    console.log("📊 Context value changed:", { totalCourses, coursesCount: courses.length });
  }, [totalCourses, courses]);
  
  return (
    <CourseCountContext.Provider value={{ 
      totalCourses, 
      setTotalCourses, 
      courses, 
      setCourses,
      refreshCourses
    }}>
      <div className='min-h-screen bg-gray-50'>
        {/* Sidebar - Fixed bên trái */}
        <div className='md:w-64 hidden md:block fixed h-screen bg-white border-r border-gray-200'>
          <SideBar />
        </div>
        
        {/* Main Content */}
        <div className='md:ml-64'>
          {/* Header */}
          <DashboardHeader />
          
          {/* Content */}
          <div className='p-5 md:p-8'> 
            {children}
          </div>
        </div>
      </div>
    </CourseCountContext.Provider>
  )
}

export default DashboardLayout