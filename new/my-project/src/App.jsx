import React, { useEffect } from "react";
import axios from "axios";

function App() {

  const getPost = async () => {
    try {
      const response = await axios.get("https://fakestoreapi.com/products");
      console.log("data =>", response.data);
    } catch (error) {
      console.log("fail ho gaya", error);
    }
  };

  useEffect(() => {
    getPost();
  }, []);

  return (
    <div>
      <h1>My App</h1>
    </div>
  );
}

export default App;