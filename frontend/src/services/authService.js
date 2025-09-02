import { userLogin, userRegister } from "../redux/features/auth/authActions";
import store from "../redux/store";

export const handleLogin = (e, email, password, role) => {
  e.preventDefault();
  try {
    if(!role || !email || !password){
        return alert("Please Provide All Fields")
    }
    store.dispatch(userLogin({email, password, role}));
  } catch (error) {
    console.log("Error in login: ", error);
  }
};
export const handleRegister = (
  e,
  name,
  role,
  email,
  password,
  organisationName,
  hospitalName,
  website,
  address,
  phone,
  age,
  gender,
  weight
) => {
  e.preventDefault();
  try {
    if (role === 'donar') {
      if (!age || Number(age) < 18) {
        alert('Donors must be at least 18 years old');
        return;
      }
    }
    store.dispatch(userRegister(
      {name,
      role,
      email,
      password,
      organisationName,
      hospitalName,
      website,
      address,
      phone,
      age: age ? Number(age) : undefined,
      gender: gender || undefined,
      weight: weight ? Number(weight) : undefined,
      }
    ))
  } catch (error) {
    console.log("Error in Register: ", error);
  }
};
