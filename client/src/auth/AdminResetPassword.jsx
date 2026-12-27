import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
const AdminResetPassword = () => {

  const { token } = useParams();

  const navigate = useNavigate();

  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {

    e.preventDefault();
    setMessage("");

    try {

      const res = await axiosInstance.post("/api/auth/admin/reset-password",

        {
          token,
          password,
        },
      );

      setMessage(res.data.message);

      setTimeout(() => {

        navigate("/admin/login");

      }, 2000);

    }

    catch (error) {

      setMessage(
        error.response?.data?.message || "Could not reset the password. Please try again."
      );

    }

  };

  return (

    <div>

      <form onSubmit={handleSubmit}>

        <input

          type="password"
          minLength={6}
          required

          placeholder="New Password"

          value={password}

          onChange={(e) => setPassword(e.target.value)}

        />

        <button>

          Reset Password

        </button>

      </form>

      <p>{message}</p>

    </div>

  );

};

export default AdminResetPassword;