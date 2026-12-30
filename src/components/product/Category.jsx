import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { URL } from "../../context/url";

/** Category thumbnail with a lettered placeholder when the image is missing or broken. */
const CategoryImage = ({ src, name, index }) => {
  const [broken, setBroken] = useState(!src);
  if (broken) {
    return (
      <div className="h-14 w-14 rounded-full bg-gradient-to-br from-red-50 to-rose-100 text-red-500 flex items-center justify-center text-xl font-bold">
        {(name || "?").trim().charAt(0).toUpperCase()}
      </div>
    );
  }
  return (
    <motion.img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setBroken(true)}
      className="max-h-full max-w-full object-contain filter drop-shadow-sm rounded"
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1, transition: { delay: index * 0.05 + 0.2 } }}
    />
  );
};

const CategoryGrid = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${URL}/search/category`);
      // Skip blank category names (products saved without a category).
      setCategories(
        (response.data.data || []).filter(
          (c) => typeof c.category === "string" && c.category.trim()
        )
      );
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (category) => {
    navigate(`/products?category=${encodeURIComponent(category)}`);
  };

  const handleMouseEnter = (category, event) => {
    // Calculate position based on mouse and viewport
    const rect = event.currentTarget.getBoundingClientRect();
    let x = rect.left + rect.width / 2;
    if (x < 90) x = x * 1.6;
    if (x > 210) x = x/1.2;
    const y = rect.top - 10; // Position above the element
    
    setHoverPosition({ x, y });
    setHoveredCategory(category);
  };

  const handleMouseLeave = () => {
    setHoveredCategory(null);
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        damping: 15,
        stiffness: 200,
      },
    },
  };

  const hoverBoxVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.95 },
    visible: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { 
        type: "spring", 
        damping: 25, 
        stiffness: 300 
      }
    }
  };

  // Every category is shown up front - no "show all" step.
  const displayCategories = categories;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="w-full relative py-8 px-5 bg-gradient-to-b from-slate-50 to-slate-100 rounded-2xl shadow-sm mb-8 overflow-hidden">
        {/* Background decorations - enhanced matching the carousel component */}
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-red-400/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-purple-400/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full h-1/2 bg-rose-400/3 rounded-full blur-3xl" />
        
        {/* Header - Modern and minimal */}
        <div className="relative mb-8 flex justify-between items-center">
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-500">Browse</p>
              <h2 className="text-xl md:text-2xl font-extrabold text-slate-800">Shop by category</h2>
            </div>
          </motion.div>
        </div>
        
        {/* Categories grid - enhanced with better spacing and transition effects */}
        <div className="relative" ref={containerRef}>
          <motion.div 
            className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5 md:gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {loading
              ? [...Array(10)].map((_, index) => (
                  <motion.div key={`skeleton-${index}`} variants={itemVariants}>
                    <div className="w-full aspect-square rounded-xl bg-white shadow-sm border border-slate-200 p-3 flex flex-col items-center justify-center">
                      <div className="h-3/5 w-full bg-slate-100 rounded-lg mb-3 animate-pulse"></div>
                      <div className="h-4 w-2/3 bg-slate-100 rounded-md animate-pulse"></div>
                    </div>
                  </motion.div>
                ))
              : displayCategories.map((category, index) => (
                  <motion.div 
                    key={index} 
                    variants={itemVariants}
                    onClick={() => handleCategoryClick(category.category)}
                    onMouseEnter={(e) => handleMouseEnter(category, e)}
                    onMouseLeave={handleMouseLeave}
                    onTouchStart={(e) => handleMouseEnter(category, e)}
                    onTouchEnd={handleMouseLeave}
                    className="cursor-pointer"
                  >
                    <motion.div
                      whileHover={{ 
                        scale: 1.05, 
                        boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.1)" 
                      }}
                      className="w-full aspect-square rounded-xl bg-white shadow-sm border border-slate-200/80 hover:border-red-200 hover:shadow-md p-3 flex flex-col items-center justify-center transition-all duration-300 relative overflow-hidden"
                    >
                      {/* Top accent bar */}
                      <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-red-400 to-rose-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      
                      {/* Top right corner accent */}
                      <div className="absolute -right-2 -top-2 w-8 h-8 bg-gradient-to-br from-red-400 to-rose-500 rotate-45 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
                      
                      {/* Category image */}
                      <div className="h-3/5 w-full flex items-center justify-center mb-3">
                        <CategoryImage src={category.image} name={category.category} index={index} />
                      </div>
                      
                      {/* Category name */}
                      <p className="text-sm font-medium text-center truncate max-w-full text-slate-600 hover:text-red-500 transition-colors duration-300">
                        {category.category}
                      </p>
                    </motion.div>
                  </motion.div>
                ))}
          </motion.div>
          
          {/* Hover info box - enhanced with better styling */}
          <AnimatePresence>
            {hoveredCategory && (
              <motion.div
                variants={hoverBoxVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="fixed z-50 bg-white rounded-xl shadow-xl p-4 pointer-events-none transform -translate-x-1/2 -translate-y-full w-60 border border-slate-100"
                style={{ 
                  top: `${hoverPosition.y}px`, 
                  left: `${hoverPosition.x}px` 
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="h-24 w-24 mb-3 flex items-center justify-center">
                    <CategoryImage key={hoveredCategory.category} src={hoveredCategory.image} name={hoveredCategory.category} index={0} />
                  </div>
                  
                  <h4 className="font-bold text-lg mb-2 bg-gradient-to-r from-red-500 to-rose-600 bg-clip-text text-transparent">
                    {hoveredCategory.category}
                  </h4>
                  
                  <p className="text-sm text-gray-600 text-center">
                    Explore our {hoveredCategory.category} collection with the latest styles and trends.
                  </p>
                  
                  {/* Triangle pointer - refined */}
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-white"></div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
      </div>
    </div>
  );
};

export default CategoryGrid;