import React, { useState } from 'react';
import {
    Typography,
    Button,
    Card,
    CardContent,
    CardActions,
    CardHeader,
    Avatar,
    Stack,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AttachEmailIcon from '@mui/icons-material/ForwardToInbox';
import { red } from '@mui/material/colors';
import ShareIcon from '@mui/icons-material/Share';


export default function ClipboardCopy(props) {
    const [isCopied, setIsCopied] = useState(false);
    const [DeawerOpen, SetDeawerOpen] = useState(false);

    // This is the function we wrote earlier
    async function copyTextToClipboard(text) {
        if ('clipboard' in navigator) {
            return await navigator.clipboard.writeText(text);
        } else {
            return document.execCommand('copy', true, text);
        }
    }

    // onClick handler function for the copy button
    const handleCopyClick = () => {
        // Asynchronously call copyTextToClipboard
        copyTextToClipboard(props.copyText)
            .then(() => {
                // If successful, update the isCopied state value
                setIsCopied(true);
                setTimeout(() => {
                    setIsCopied(false);
                }, 3000);
            })
            .catch((err) => {
                console.log(err);
            });

        if (props.SaveDocument) {
            props.SaveDocument()
        }
    }

    

    return (
        <div style={{ maxWidth: '100%' }}>
            <Card sx={{ maxWidth: '100%', overflow: 'hidden' }}>
                <CardHeader
                    title="Share Link"                    
                    avatar={
                        <Avatar sx={{ bgcolor: red[500] }} aria-label="recipe" >
                            <ShareIcon />
                        </Avatar>
                    }
                />
                <CardContent>
                    
                    <Typography
                        component="div"
                        gutterBottom
                        sx={{
                            color: red[500],
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontWeight: 600,
                            lineHeight: 1.45,
                            wordBreak: 'break-all',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {props.copyText}
                    </Typography>

                </CardContent>
                <CardActions sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <Stack
                        direction={{ xs: 'column' }}
                        spacing={1}
                        sx={{ width: '100%' }}
                    >
                        <a href={`mailto:?subject=${props.newtitle}%20&body=%0D%0APlease%20use%20following%20link%3A%0D%0A%0D%0A${props.copyText}`}>
                            <Button
                                startIcon={<AttachEmailIcon />}
                            >
                                Email Link
                            </Button>
                        </a>

                    <Button
                        onClick={handleCopyClick}
                        startIcon={<ContentCopyIcon />}
                    >
                        {isCopied ? `Copied!` : `Copy Link`}
                        </Button>

                        {/* <Button
                            onClick={() => SetDeawerOpen(true)}
                            startIcon={<QrCode2Icon />}
                        >
                            QR Code
                        </Button> */}
                        
                        </Stack>
                </CardActions>

            </Card>
            
        </div>
    );
}
