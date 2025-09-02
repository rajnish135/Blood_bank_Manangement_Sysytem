import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ProgressBar } from "react-loader-spinner";
import Layout from "../components/shared/Layout/Layout";
import Modal from "../components/shared/modal/Modal";
import API from "../services/API";
import moment from 'moment'

const HomePage = () => {
  const [data,setData] = useState([]);
  const { loading, error, user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  // ✅ Redirect users to their dashboard based on role
  useEffect(() => {
    if (user && user.role) {
      switch (user.role) {
        case "admin":
          navigate("/admin");
          break;
        case "donar":
          navigate("/donar");
          break;
        case "hospital":
          navigate("/hospital");
          break;
        case "organisation":
          // stay on homepage for org
          break;
        default:
          break;
      }
    }
  }, [user, navigate]);

  const getBloodRecords = async () => {
    try {
      const { data } = await API.get('/inventory/get-inventory');
      if (data?.success) {
        setData(data?.inventory);
      }
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    if (user?.role === 'organisation') {
      getBloodRecords();
    }
  }, [user])

  // Org only view
  if (user?.role !== 'organisation') {
    return (
      <Layout>
        {error && <span>{alert(error)}</span>}
        {loading && (
          <div className="d-flex justify-content-center align-items-center">
            <ProgressBar visible={true} height="200" width="200" color="#4fa94d" ariaLabel="progress-bar-loading" />
          </div>
        )}
      </Layout>
    );
  }

  return (
    <Layout>
      {error && <span>{alert(error)}</span>}
      {loading ? (
        <div className="d-flex justify-content-center align-items-center">
          <ProgressBar
            visible={true}
            height="200"
            width="200"
            color="#4fa94d"
            ariaLabel="progress-bar-loading"
            wrapperStyle={{}}
            wrapperClass=""
          />
        </div>
      ) : (
        <>
          {/* Org homepage */}
          <h4
            className="ms-4"
            data-bs-toggle="modal"
            data-bs-target="#staticBackdrop"
            style={{ cursor: "pointer" }}
          >
            <i className="fa-regular fa-square-plus text-success py-4"></i>
            &nbsp;Add To Inventory
          </h4>

          <div className="container m-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="m-0">Stock Summary</h5>
              <div>
                <label className="form-check-label me-2">Show only low stock</label>
                <input type="checkbox" className="form-check-input" onChange={async (e)=>{
                  try {
                    const { data } = await API.get(`/inventory/stock-summary?lowOnly=${e.target.checked}`);
                    if (data?.success) {
                      setData([]);
                      setInventoryData([]);
                      // reuse inventory table structure differently: we will display a simple table below recent logs
                      window.stockSummaryRows = data.rows; // quick store
                    }
                  } catch (err) { console.log(err); }
                }} />
              </div>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Blood Group</th>
                  <th scope="col">InventoryType</th>
                  <th scope="col">Quantity</th>
                  <th scope="col">Donor/Hospital Email</th>
                  <th scope="col">Time Date</th>
                </tr>
              </thead>
              <tbody>
                {(window.stockSummaryRows || data)?.map((record) => (
                  <tr
                    className={
                      record.status ? (record.status === 'low' ? 'table-danger' : 'table-success') : (record.inventoryType?.toLowerCase() === "in" ? "table-success" : "table-danger")
                    }
                    key={record._id}
                  >
                    <td>{record.bloodGroup || '-'}</td>
                    <td>{record.inventoryType ? record.inventoryType.toUpperCase() : (record.available + ' ml')}</td>
                    <td>{record.quantity ? `${record.quantity} ml` : (record.min + ' ml min')}</td>
                    <td>{record.email || record.status || '-'}</td>
                    <td>{record.createdAt ? moment(record.createdAt).format("DD/MM/YYYY hh:mm A") : (record.lastUpdated ? moment(record.lastUpdated).format("DD/MM/YYYY hh:mm A") : '-')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Modal />
        </>
      )}
    </Layout>
  );
};

export default HomePage;
