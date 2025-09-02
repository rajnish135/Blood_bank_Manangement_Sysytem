import React, { useEffect, useState } from 'react'
import Layout from '../../components/shared/Layout/Layout'
import API from "../../services/API";
import moment from 'moment';
import { ProgressBar } from "react-loader-spinner";
import Modal from '../../components/shared/modal/Modal';


const Donar = () => {

  const [data, setData] = useState([]);
  const [temp,setTemp] = useState(false);
  //find donar records
  const getDonars = async () => {
    try {
      const { data } = await API.get("/inventory/donor-stats");
      if (data?.success) {
        setData(data?.rows);
      }
    } catch (error) {
      console.log(error);
    }finally{
      setTemp(false);
    }
  };

  useEffect(() => {
    setTemp(true);
    getDonars();
  }, []);

  return (
    <Layout>
        <div className="d-flex align-items-center justify-content-between p-3">
          <h4 className="m-0">Donors</h4>
        </div>
        {temp ? (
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
        <div className="container mt-2">
          <table className="table m-3 border-primary">
            <thead>
              <tr className='table-active'>
                <th scope="col">Donor Name</th>
                <th scope="col">Contact</th>
                <th scope="col">Blood Groups</th>
                <th scope="col">Total Donations</th>
                <th scope="col">Total Quantity</th>
                <th scope="col">Last Donation Date</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((d) => (
                <tr key={d.donorId}>
                  <td>{d.name}</td>
                  <td>{d.contact}</td>
                  <td>{(d.bloodGroups || []).join(', ')}</td>
                  <td>{d.totalDonationsCount}</td>
                  <td>{d.totalQuantity} ml</td>
                  <td>{d.lastDonationDate ? moment(d.lastDonationDate).format('DD/MM/YYYY hh:mm A') : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
    </Layout>
  )
}

export default Donar