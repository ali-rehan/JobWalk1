import React, { useState, useEffect, useRef } from 'react';
import makeStyles from '@mui/styles/makeStyles';
import { API, graphqlOperation } from "aws-amplify";
import { createSvcbotDb } from '../graphql/mutations';
import { useSelector, useDispatch } from 'react-redux';
import ReactPlayer from 'react-player';
//import { SendEmail } from '../utils/SendEmail';
//import { Buffer } from 'buffer';
import {
    TextField,
    Box,
    Button,
    Grid,
    Backdrop,
    CircularProgress,
    Stack,
    Card,
    CardContent,
    Step, StepLabel, StepContent, Stepper,
    IconButton, Avatar, CardHeader, Paper, Snackbar,
    FormControl, InputLabel, Select, OutlinedInput, Chip, MenuItem,
    Typography,
} from '@mui/material';
import HTMLtoReact from 'html-react-parser';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import CheckInStatusSummery from '../List/CheckInStatusSummery';
import {
    removeEmptyStringElements,
    NewPageId,
    UpdateData,
    FindCategoryIcon
} from '../utils/CommonGraphql';

import ClipboardCopy from '../components/ClipboardCopy';
import DrawerShow from '../utils/DrawerModule';
import { isMobile } from 'react-device-detect';
import SelectAssets from '../components/SelectAssets';
import { Buffer } from 'buffer';
import EditNoteIcon from '@mui/icons-material/EditNote';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ReactToPrint from 'react-to-print';
import QRCodeCompanyAdd from '../components/QRCodeCompanyAdd';

//import GoogleAutoComplete from '../views/modules/GoogleMapPlace';



const UUid = NewPageId("SRDetail");

//const useStyles = makeStyles((theme) => ({
//    root: {
//        // backgroundColor: theme.palette.background.dark,
//        //minHeight: '100%',
//        padding: theme.spacing(2),
//    },
//    paper: {
//        padding: theme.spacing(2),
//        color: theme.palette.text.secondary,
//    },
//}));

const GetName = (email, rr) => {

    let newname = email.replace("_", " ")
    newname = newname.replace(".", " ")
    newname = newname.replace("-", " ")
    const cleanedInput = newname.split('@')[0]?.replace(/[^\w]/g, ' ').split(' ');
    const capitalizedInput = cleanedInput?.map(word => {
        return word[0]?.toUpperCase() + word.substring(1);
    }).join(' ');

    console.log("GetName", rr, email, capitalizedInput);

    return capitalizedInput
}

const Capatalize = (email) => {

    const cleanedInput = email.split(' ');
    const capitalizedInput = cleanedInput?.map(word => {
        return word[0]?.toUpperCase() + word.substring(1);
    }).join(' ');

    return capitalizedInput
}

const getIcon = (filetypes) => {
    let Icontype = "pdf"
    switch (filetypes) {
        case 1:
            Icontype = "zip";
            break;
        case 2:
            Icontype = "pdf";
            break;
        case 3:
            Icontype = "Image";
            break;
        default:
            Icontype = "Image";
    }

    return FindCategoryIcon(Icontype);

}

const names = ["No Flag", "Need Service", "Need Repairs", "Need Replacement", "Need Update", "Need Investigation"];

export default function SimpleCard(props) {
    const componentRef = useRef();
    console.log("EachWOTest.WorkOrderPage.props", props)

    //
    return (
        <>

            <Box sx={{ m: 2 }}>
                <Stack
                    direction={{ xs: 'column' }}
                    spacing={2}
                >
                    <ReactToPrint
                        trigger={() => <Button
                            variant="contained"
                            color="primary"
                        >
                            Print
                        </Button>}
                        content={() => componentRef.current}
                    />

                </Stack>
            </Box>

            <div ref={componentRef}>

                <Box sx={{
                    maxWidth: 'md',
                    m: 1
                }} >

                    <Grid container
                        spacing={1}
                        direction="row"
                        justifyContent="center"
                        alignItems="stretch"
                    >

                        <Grid item xs={12}>
                            
                            <Typography variant="h1" gutterBottom>
                                {props.Title}  
                            </Typography>
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant="h4" gutterBottom>
                                {props.Description}
                            </Typography>
                        </Grid>

                        {/*
                            props.Category !== "Person" ? (<>

                        <Grid item xs={12}>
                            <Typography variant="h1" gutter>
                                Link:
                            </Typography>
                        </Grid>

                        
                        <Grid item xs={12}>
                            <Typography variant="h4" gutterBottom>
                                {props.CompanyLink}
                            </Typography>
                            </Grid>

                            </>) : null
                        */}

                        <Grid item xs={12}>
                            <QRCodeCompanyAdd
                                CompanyLink={props.CompanyLink}
                            />
                            </Grid>
                        

                    </Grid>


                </Box>
            </div>

            <Box sx={{ m: 2 }}>
                <Stack
                    direction={{ xs: 'column' }}
                    spacing={2}
                >
                    <ReactToPrint
                        trigger={() => <Button
                            variant="contained"
                            color="primary"
                        >
                            Print
                        </Button>}
                        content={() => componentRef.current}
                    />

                </Stack>
            </Box>
        </>
    );
}
