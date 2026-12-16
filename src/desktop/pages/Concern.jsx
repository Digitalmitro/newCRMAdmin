import { useEffect, useState } from "react";
import { onSoftRefresh } from "../../utils/socket";

function Concern() {
  const [concerns, setConcerns] = useState([]);
  const token = localStorage.getItem("token");

 
 // ActualPunchIn/Out hold the employee's IST wall-clock time: an ISO string
 // whose clock fields are that time (web forms) or "HH:mm" (app).
 const wallTime = (v) => {
    if (!v) return null;
    const m = String(v).match(/T(\d{2}):(\d{2})/) || String(v).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return String(v);
    const h = Number(m[1]);
    return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
  };

 const getAllConcerns = async () => {
    const response = await fetch(
      `${import.meta.env.VITE_BACKEND_API}/concern/all`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    const data = await response.json();
    setConcerns(data?.concerns);
  };
  
 useEffect(() => {
  
    const unsubscribe = onSoftRefresh((data) => {
      if (data.type === "Concern") {
        getAllConcerns();
      }
    });
    getAllConcerns();
    return () => unsubscribe();
  }, []);


  const handleApprove = async (id, cid) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_API}/concern/approve/${id}/${cid}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        getAllConcerns();
        // Sidebar's pending-concerns badge listens for this in the same tab
        // — a direct, immediate signal rather than relying solely on the
        // soft-refresh socket round-trip for the admin who just acted.
        window.dispatchEvent(new Event("concern-status-changed"));
      }
    } catch (error) {
      //(error);
    }
  };

  const handleDeny = async (id, cid) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_BACKEND_API}/concern/reject/${id}/${cid}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        getAllConcerns();
        window.dispatchEvent(new Event("concern-status-changed"));
      }
    } catch (error) {
      //(error);
    }
  };

  // Backend already returns these sorted by createdAt descending (latest
  // first) - was previously re-sorted here to group all "Pending" items
  // first, which silently broke pure date ordering.

  return (
    <div className="p-4 mt-6">
      <h2 className="text-red-500 font-semibold px-4">Employee Concern</h2>
      <div className="overflow-auto h-[420px] mt-4 rounded-lg">
        <table className="w-full border-collapse">
          <thead className="bg-orange-500 text-white text-[14px] sticky top-0 z-10">
            <tr>
              <th className="p-2 border border-gray-300">Name</th>
              <th className="p-2 border border-gray-300">Email</th>
              <th className="p-2 border border-gray-300">Date</th>
              <th className="p-2 border border-gray-300">Message</th>
              <th className="p-2 border border-gray-300">Message Type</th>
              <th className="p-2 border border-gray-300">Requested Time</th>
              <th className="p-2 border border-gray-300">Status</th>
              <th className="p-2 border border-gray-300">Action</th>
            </tr>
          </thead>
          <tbody className="bg-gray-100 text-gray-700 text-[13px]">
            {concerns.map((con, i) => (
              <tr
                className="hover:bg-orange-100 transition-all duration-200 text-center"
                key={i}
              >
                <td className="p-2 border border-gray-300">
                  {con?.user_id?.name || con?.name}
                </td>
                <td className="p-2 border border-gray-300">
                  {con?.user_id?.email || con?.email}
                </td>
                <td className="p-2 border border-gray-300">
                  {con?.user_id?.currentDate || con?.ConcernDate}
                </td>
                <td className="p-2 border border-gray-300">{con?.message}</td>
                <td className="p-2 border border-gray-300">
                  {con?.concernType}
                </td>
                <td className="p-2 border border-gray-300 whitespace-nowrap">
                  {wallTime(con?.ActualPunchIn) || wallTime(con?.ActualPunchOut) ? (
                    <>
                      <div>In: {wallTime(con?.ActualPunchIn) || "-"}</div>
                      <div>Out: {wallTime(con?.ActualPunchOut) || "-"}</div>
                    </>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="p-2 border border-gray-300 font-semibold">
                  <span
                    className={`px-2 py-1 rounded ${con.status === "Pending"
                      ? "bg-yellow-400 text-black"
                      : con.status === "Approved"
                        ? "bg-green-500 text-white"
                        : "bg-red-500 text-white"
                      }`}
                  >
                    {con?.status}
                  </span>
                </td>
                <td className="p-2 border border-gray-300 space-y-1">
                  {con?.status === "Pending" && (
                    <>
                      <button
                        className="bg-green-500 text-white px-2 py-1 rounded"
                        onClick={() =>
                          handleApprove(con?.user_id?._id, con?._id)
                        }
                      >
                        Approve
                      </button>
                      <button
                        className="bg-red-500 text-white px-4.5 py-1 rounded"
                        onClick={() => handleDeny(con?.user_id?._id, con?._id)}
                      >
                       &nbsp;&nbsp;&nbsp; Deny &nbsp;&nbsp;&nbsp;
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Concern;
