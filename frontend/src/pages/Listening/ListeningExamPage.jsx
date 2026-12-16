import {useParams, useSearchParams} from "react-router-dom";
import ListeningExam from "./ListeningExam.jsx";
import {useEffect, useState} from "react";
import ListeningPartSelectionPage from "../../components/sections/listening/ListeningPartSelectionPage.jsx";
import API_URL from "../../constant/apiConfig";

const ListeningExamPage = () =>{
    const [ListeningTest, setListeningTest] = useState(null);

    const {examid} = useParams();
    const [sp] = useSearchParams()
    const mode = sp.get("mode");
    const part = sp.get("part");
    const attemptId = sp.get("attemptId");
    useEffect(() => {
        const fetchdata = async () => {
            const response = await fetch(`${API_URL}/listening-tests/${examid}`);
            const data = await response.json();
            setListeningTest(data);
        }
        fetchdata();
    },[])
    if (mode === "review") {
        return (
            <ListeningExam
                mode="review"
                part={part}
                ListeningTest={ListeningTest}
                attemptId={attemptId}
            />
        );
    }
    else if(mode==="full_test"){
        return <ListeningExam mode="full_test" ListeningTest={ListeningTest} />
    }

    else if(part!=null){
        return <ListeningExam mode="practice" part={part} ListeningTest={ListeningTest}/>
    }
    else return <ListeningPartSelectionPage examid={examid} ListeningTest={ListeningTest}/>
}
export default ListeningExamPage;